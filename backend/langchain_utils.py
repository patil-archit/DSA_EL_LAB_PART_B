from langchain_community.chat_models import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
import os

# We will try to use an environment variable if available, otherwise mock it or use a default
# For this lab, we might not have a KEY, so we handle that gracefully.

class LangChainExplainer:
    def __init__(self):
        # Check for various common keys
        api_key = os.getenv("OPENAI_API_KEY")
        
        self.active = False
        if api_key:
            self.llm = ChatOpenAI(temperature=0.3)
            self.active = True
        else:
            print("WARNING: No LLM API Key found. LangChain explanations will be mocked.")

    def explain_risk(self, service: str, entropy: float, reuse_count: int, crack_time: str) -> str:
        """
        Generates a natural language explanation of the password risk.
        Does NOT send the actual password, only the metrics.
        """
        if not self.active:
            return self._mock_explanation(service, entropy, reuse_count, crack_time)

        prompt = ChatPromptTemplate.from_template(
            """
            You are a cybersecurity expert. Analyze the following security metrics for a password used for the service "{service}".
            Do NOT ask for the password.
            
            Metrics:
            - Entropy: {entropy} bits
            - Reuse Count: {reuse_count} (Used on this many services unique to this password)
            - Estimated Crack Time: {crack_time}
            
            Explain the risk level in simple terms to a non-technical user.
            If reuse_count > 1, emphasize the danger of "Credential Stuffing".
            If entropy is low (<50), emphasize the danger of "Brute Force".
            Keep it under 3 sentences.
            """
        )
        
        chain = prompt | self.llm | StrOutputParser()
        try:
            return chain.invoke({
                "service": service, 
                "entropy": entropy, 
                "reuse_count": reuse_count, 
                "crack_time": crack_time
            })
        except Exception as e:
            return f"Error generating explanation: {str(e)}"

    def _mock_explanation(self, service, entropy, reuse_count, crack_time):
        risk = "HIGH" if entropy < 50 or reuse_count > 1 else "LOW"
        msg = f"Your password for {service} has {entropy} bits of entropy and would take {crack_time} to crack."
        if reuse_count > 1:
            msg += f" WARNING: You are reusing this password on {reuse_count} services. This allows attackers to breach multiple accounts at once."
        elif entropy < 50:
            msg += " It is too simple and susceptible to brute-force attacks."
        else:
            msg += " It looks reasonably strong."
        return msg
